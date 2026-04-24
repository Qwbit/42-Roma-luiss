#ifndef AFORM_HPP
#define AFORM_HPP

#include <iostream>
#include <string>
#include <exception>
#include "Bureaucrat.hpp"

class Bureaucrat;

class AForm {
protected:
    const std::string _name;
    bool _isSigned;
    const int _signGrade;
    const int _execGrade;
    
    AForm();

public:
    AForm(const std::string& name, int signGrade, int execGrade);
    AForm(const AForm& src);
    virtual ~AForm();
    
    AForm& operator=(const AForm& rhs);

    const std::string& getName() const;
    bool isSigned() const;
    int getSignGrade() const;
    int getExecGrade() const;
    
    void beSigned(const Bureaucrat& bureaucrat);
    virtual void execute(const Bureaucrat& executor) const = 0;

    class GradeTooHighException : public std::exception {
        public: const char* what() const throw();
    };
    
    class GradeTooLowException : public std::exception {
        public: const char* what() const throw();
    };
    
    class FormNotSignedException : public std::exception {
        public: const char* what() const throw();
    };
};

std::ostream& operator<<(std::ostream& os, const AForm& form);

#endif