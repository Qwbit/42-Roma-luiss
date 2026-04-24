#ifndef PRESIDENTIALPARDONFORM_HPP
#define PRESIDENTIALPARDONFORM_HPP

#include "AForm.hpp"

class PresidentialPardonForm : public AForm {

    
public:

    PresidentialPardonForm(const std::string& target);
    virtual void execute(const Bureaucrat& executor) const;

    static AForm* create(const std::string& target) {
        return new PresidentialPardonForm(target);
    }

private:
    std::string _target;
};

#endif