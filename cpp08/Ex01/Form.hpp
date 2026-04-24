#ifndef FORM_HPP
#define FORM_HPP

#include <iostream>
#include <string>
#include <stdexcept>

class Bureaucrat;

class Form {
private:
    const std::string _name;
    bool _isSigned;
    const int _signGrade;
    const int _executeGrade;

public:
    Form();
    Form(const std::string& name, int signGrade, int executeGrade);
    Form(const Form& src);
    ~Form();

    Form& operator=(const Form& rhs);

    const std::string& getName() const;
    bool isSigned() const;
    int getSignGrade() const;
    int getExecuteGrade() const;

    void beSigned(const Bureaucrat& bureaucrat);

    class GradeTooHighException : public std::exception {
        public: const char* what() const throw();
    };

    class GradeTooLowException : public std::exception {
        public: const char* what() const throw();
    };
};

std::ostream& operator<<(std::ostream& os, const Form& form);

#endif