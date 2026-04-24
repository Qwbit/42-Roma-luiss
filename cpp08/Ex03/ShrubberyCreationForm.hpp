#ifndef SHRUBBERYCREATIONFORM_HPP
#define SHRUBBERYCREATIONFORM_HPP

#include "AForm.hpp"
#include <fstream>

class ShrubberyCreationForm : public AForm {

    
public:

    ShrubberyCreationForm(const std::string& target);
    virtual void execute(const Bureaucrat& executor) const;

    static AForm* create(const std::string& target) {
        return new ShrubberyCreationForm(target);
    }

private:
    std::string _target;
};

#endif
